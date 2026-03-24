$(document).ready(function() {
		$('#back-button').attr('disabled', true);
		$('#back-button').click(pcex.back);
		
		$('#next-button').click(pcex.next);
		$('#next-button').attr('disabled', false);
		
		$("#hideExplanation").click(function(){
			$(".explanation").hide();
			$("#showExplanation").show();
			$("#hideExplanation").hide();
			pcex.trackUserActivity();
		});
		
		$("#showExplanation").click(function(){
			$(".explanation").show();
			$("#hideExplanation").show();
			$("#showExplanation").hide();
			pcex.trackUserActivity();
		});
		
		var language = url('?lang');
		var set = url('?set');
		pcex.parse(language, set);
});

var pcex = {
  userCredentials: null,  
  jsonData: null,
  activityIndex: 0,
  numberOfGoals: 0,
  isPython: false,
  indentChar: null,
  codeHighlightClass: null,
  commentString: null,

  currentGoal: null,
  currentGoalIndex: 0,
  
	parse: function(language, setName) {
		$.getJSON("data/" + language + "_" + setName + ".json?v=201710081434", function(data) {
			pcex.jsonData = data;
			
			pcex.numberOfGoals = pcex.jsonData.activityGoals.length;
			pcex.setLanguageSettings(language);
			pcex.setUserCredentials();
			pcex.init();
		});
	},
  
   setUserCredentials: function() {
		var usr = url('?usr');
		var grp = url('?grp');
		var sid = url('?sid');
	   
		if(usr && grp && sid) {
			pcex.userCredentials = {
			  user: usr,
			  group: grp,
			  sessionId: sid
			};
		}
  },
  
  setLanguageSettings(language) {
		pcex.isPython = language === 'PYTHON';
		if(pcex.isPython) {
			pcex.indentChar = '    ';
			pcex.commentString = '#';
			pcex.codeHighlightClass = 'python';
		} else {
			pcex.indentChar = '    ';
			pcex.commentString = '//';
			pcex.codeHighlightClass = 'java';
		}
  },
  
  init: function() {
		pcex.currentGoal = pcex.jsonData.activityGoals[pcex.currentGoalIndex];
		pcex.currentGoal.goalDescription = pcex.currentGoal.goalDescription.replace(/\\n/g, '<br>');
		
		var firstLineNumberWithExplanation = -1;
		var lineCount = 1; 
		
		$.each(pcex.currentGoal.lineList, function(i, line) {
			if(line.commentList.length > 0) {
				if(firstLineNumberWithExplanation == -1) {
					firstLineNumberWithExplanation = line.number;
				}
				
				var helpSpan = document.createElement('p');
				$(helpSpan).attr('id', 'help_comment_' + line.id);
				$(helpSpan).attr('class', 'explanation');

				$(helpSpan).attr('help_index', 0);
				$.each(line.commentList, function(j, comment) {
					var line_no = "";
					if (j == 0){
						 line_no = line_no.concat("Line ", "".concat(lineCount,".&nbsp;&nbsp;"));
						 line.number = lineCount
						 line_no = line_no.italics();
						 line_no = line_no.fontcolor("#A0A0A0")
					}
					var helpText = "".concat(line_no, comment.replace(/"/g, '\''));
					$(helpSpan).append(helpText);
					$(helpSpan).append('<br/>');

				}); 
				$('#div_content').append(helpSpan);
				lineCount = lineCount + 1
			}
			var pre = document.createElement('pre');
			var code = document.createElement('code');
			code.setAttribute("class",pcex.codeHighlightClass);
			pre.setAttribute("class",'codeBox');
			var lineContent = pcex.createLineContent(line); 
			
			if (pcex.getIndentedCode(line).trim().startsWith(pcex.commentString))
			{
			   var helpSpan = document.createElement('p');
				$(helpSpan).attr('class', 'explanation');
				$(helpSpan).attr('style', 'padding-top:10px');

				$(helpSpan).append(lineContent);
				$('#div_content').append(helpSpan);
			} else {
				$(code).append(lineContent);
				$(pre).append(code);
				$('#div_content').append(pre);
				hljs.highlightBlock(code);
			}
			
		});
		
		var fileName = pcex.currentGoal.fileName.replace(".java", "").replace(".py", "");
		
		if(pcex.currentGoalIndex == 0) {
			var umParams = "app=46" + 
					"&act=" + fileName +
					"&sub=" + firstLineNumberWithExplanation + 
					"&res=-1" + 
					"&svc=masterygrids";
			
			pcex.reportCheckResultToUm(umParams);
			
			$('#back-button').hide()
			$('#next-button').show()
		} else {
			var umParams = "app=47" +
					"&act=PCEX_Challenge"+ 
					"&sub=" + fileName + 
					"&res=0" + 
					"&svc=masterygrids";
					
			pcex.reportCheckResultToUm(umParams);
			$('#back-button').show()
			
			if(pcex.currentGoalIndex == (pcex.numberOfGoals -1)) {
				$('#next-button').hide()
			} else {
				$('#next-button').show()
			}
		}

		pcex.changeStyleToFullyWorkedOut();
		$('#goal_title').html("<img src='img/reader-24_white.png'>Example: " + pcex.currentGoal.name + "</img>");
	
		$(".explanation").show();
		$("#hideExplanation").show();
		$("#showExplanation").hide();
		pcex.trackUserActivity();
	},

	createLineContent: function(line) {
		var lineContent = document.createElement('div');
		var indentedCode = pcex.getIndentedCode(line);
	
		if(indentedCode.trim().startsWith(pcex.commentString)) { //Highlight step lines
			indentedCode = indentedCode.trim();			
			lineContent.setAttribute("style","font-weight:bold");
		} else {
			 $(lineContent).attr("id", "line_" + line.id).addClass('line');
		}
		
		if(line.commentList.length > 0) {
			lineContent.appendChild(document.createTextNode(indentedCode));
		} else {
		    if(indentedCode.trim().startsWith(pcex.commentString)) {
			  lineContent.innerHTML=indentedCode.replace("//","") + "\n"; 
			} else {
			  lineContent.innerHTML=indentedCode + "\n";
			}
		}
		var lineNumberSpan = document.createElement('span');
		var lineNumber = String("  " + line.number).slice(-2);
	
		$(lineNumberSpan).addClass('linenumber').html(lineNumber); //To have a fixed length line number, which is 2 in all cases.
		if(!indentedCode.trim().startsWith(pcex.commentString)) { //Highlight step lines
			$(lineContent).prepend(lineNumberSpan);
		} 			
					
		return lineContent;
	},
	
	getIndentedCode: function(line) {
		return pcex.indentChar.repeat(line.indentLevel) + line.content.trim();
	},
		
	next: function() {
		$('#back-button').attr('disabled', false).addClass('waves-effect waves-light');
		
		pcex.currentGoalIndex++;
		pcex.clearScreen();
		pcex.init();
		
		if(pcex.currentGoalIndex == pcex.numberOfGoals - 1) {
			$('#next-button').removeClass('btn-primary btn-challenge waves-effect waves-light').attr('disabled', true);
		}		
	},
	
	back: function() {
		pcex.currentGoalIndex--;
		pcex.clearScreen();
		pcex.init();
		
		$('#next-button').attr('disabled', false).addClass('waves-effect waves-light');
		$('#shortcut-next-button').attr('disabled', false);
		if(pcex.currentGoalIndex == 0) {
			$('#back-button').removeClass('btn-primary btn-challenge waves-effect waves-light').attr('disabled', true);
		}
	},
	
	clearScreen: function () {
		$('#div_code').empty();
		$('#div_content').empty();
		$('#div_linenumbers').empty();
	},
		
	changeStyleToFullyWorkedOut: function() {
		$('#goal_description').html(pcex.currentGoal.goalDescription);
		$('#goal_title').addClass('primary-color');
		
		$('#next-button').addClass('btn-primary');
		
		if(!$('#back-button').attr("disabled")) {
			$('#back-button').addClass('btn-primary');
		}
	},

	trackUserActivity: function() {
		if(pcex.userCredentials) {
			
			var explanationsShown = -1;
			
			if($('#hideExplanation').is(":hidden")) {
				explanationsShown = 0;
			} else {
				explanationsShown = 1;
			}
			
			var trackingData = {
				user_id: pcex.userCredentials.user,
				group_id: pcex.userCredentials.group,
				session_id: pcex.userCredentials.sessionId,
				activity_set_name: pcex.currentGoal.activityName,
				goal_name: pcex.currentGoal.fileName,
				explanations_shown: explanationsShown
			}
		
			pcex.reportToPcexServer("/pcex/api/track/control", trackingData);
		}
		
	},
	
	
	reportToPcexServer: function(url, trackingData, successFunc, errorFunc) {
		$.ajax({
		  url: url,
		  type: "POST",
		  dataType: "json", // expected format for response
		  contentType: "application/json; charset=utf-8", // send as JSON
		  data: JSON.stringify({trackingData}),
		  success: successFunc,
		  error: errorFunc
		});
	},

	reportCheckResultToUm: function(umParams) {
		if(pcex.userCredentials) {
			umParams += "&usr=" + pcex.userCredentials.user + 
					    "&grp=" + pcex.userCredentials.group +
					    "&sid=" + pcex.userCredentials.sessionId;
						
			$.ajax({
			  url: '/cbum/um?' + umParams,
			  type: "GET",
			  complete: function() {
				//called when complete
			  },

			  success: function() {
				//console.log('reported to um');
			 },

			  error: function() {
				//console.log('um report error');
			  },
			});
		}
	}
}
